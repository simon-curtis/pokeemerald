import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 11, 20, 20, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(9, 12, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 11, 9, 12) == True{} : Bool}

law cell_2:
  {Model.cell(9, 13, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(9, 12, 9, 13) == True{} : Bool}

law cell_3:
  {Model.cell(9, 14, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(9, 13, 9, 14) == True{} : Bool}

law cell_4:
  {Model.cell(9, 15, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(9, 14, 9, 15) == True{} : Bool}

law cell_5:
  {Model.cell(9, 16, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(9, 15, 9, 16) == True{} : Bool}

law cell_6:
  {Model.cell(9, 17, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(9, 16, 9, 17) == True{} : Bool}

law cell_7:
  {Model.cell(8, 17, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(9, 17, 8, 17) == True{} : Bool}

law cell_8:
  {Model.cell(7, 17, 20, 20, 12753, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(8, 17, 7, 17) == True{} : Bool}

law cell_9:
  {Model.cell(6, 17, 20, 20, 12753, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(7, 17, 6, 17) == True{} : Bool}
