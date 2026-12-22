import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 11, 20, 20, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(10, 11, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 11, 10, 11) == True{} : Bool}

law cell_2:
  {Model.cell(11, 11, 20, 20, 12762, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(10, 11, 11, 11) == True{} : Bool}

law cell_3:
  {Model.cell(12, 11, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(11, 11, 12, 11) == True{} : Bool}

law cell_4:
  {Model.cell(12, 12, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(12, 11, 12, 12) == True{} : Bool}

law cell_5:
  {Model.cell(12, 13, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(12, 12, 12, 13) == True{} : Bool}

law cell_6:
  {Model.cell(12, 14, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(12, 13, 12, 14) == True{} : Bool}

law cell_7:
  {Model.cell(12, 15, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(12, 14, 12, 15) == True{} : Bool}

law cell_8:
  {Model.cell(12, 16, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(12, 15, 12, 16) == True{} : Bool}

law cell_9:
  {Model.cell(12, 17, 20, 20, 12753, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(12, 16, 12, 17) == True{} : Bool}

law cell_10:
  {Model.cell(12, 18, 20, 20, 12769, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(12, 17, 12, 18) == True{} : Bool}

law cell_11:
  {Model.cell(13, 18, 20, 20, 12769, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(12, 18, 13, 18) == True{} : Bool}

law cell_12:
  {Model.cell(14, 18, 20, 20, 12769, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(13, 18, 14, 18) == True{} : Bool}
