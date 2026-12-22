import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(3, 6, 11, 8, 12835, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(4, 6, 11, 8, 12835, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(3, 6, 4, 6) == True{} : Bool}

law cell_2:
  {Model.cell(5, 6, 11, 8, 12835, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(4, 6, 5, 6) == True{} : Bool}

law cell_3:
  {Model.cell(6, 6, 11, 8, 12835, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(5, 6, 6, 6) == True{} : Bool}

law cell_4:
  {Model.cell(7, 6, 11, 8, 12835, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(6, 6, 7, 6) == True{} : Bool}

law cell_5:
  {Model.cell(8, 6, 11, 8, 12835, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(7, 6, 8, 6) == True{} : Bool}

law cell_6:
  {Model.cell(8, 5, 11, 8, 12835, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(8, 6, 8, 5) == True{} : Bool}

law cell_7:
  {Model.cell(8, 4, 11, 8, 12835, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(8, 5, 8, 4) == True{} : Bool}
